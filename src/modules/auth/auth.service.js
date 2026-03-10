import {generateHash,ConflictException,NotFoundException,compareHash,encrypt,createLoginCredentials,BadRequestException,
  sendEmail,emailTemplate,createNumberOtp,} from "../../common/utils/index.js";
import { create, findById, findOne, UserModel } from "../../DB/index.js";
import { HashEnum, ProviderEnum } from "../../common/enums/index.js";
import { OAuth2Client } from "google-auth-library";
import { CLIENT_IDS } from "../../../config/config.service.js";
import { deleteKey, get, increment, keys, otpBlockKey, otpKey, otpMaxRequestKey, set, ttl, update } from "../../common/services/redis.service.js";
import { emailEmitter } from "../../common/utils/email/email.event.js";


const generateAndSendConfirmEmailOtp = async (email) =>{
    const blockKey = otpBlockKey(email)
    const remainingBlockTime = await ttl(blockKey)
    if(remainingBlockTime >0){
        throw ConflictException({message: "you have reached max request trail count please try again later after 300 seconds"}) 
    }
    const maxTrialCountkey = otpMaxRequestKey(email)
    const checkMaxOtpRequest = Number(await get(maxTrialCountkey) || 0)
    if(checkMaxOtpRequest >= 3){
      await set({
        key: otpBlockKey(email),
        value: 0,
        ttl:300
      })    
    throw ConflictException({message: "you have reached max request trail count please try again later after 300 seconds"})
  }
    const code = await createNumberOtp()
    //console.log({code});
  await set({
    key: otpKey(email),
    value: await generateHash( `${code}`),
    ttl:1200
  })
  checkMaxOtpRequest > 0 ? await increment(maxTrialCountkey) : await set({key :maxTrialCountkey , value:0 , ttl:300})
  await sendEmail({
    to:email,
    subject:"Confirm-email",
    html:emailTemplate({code,title:"Confirm_Email"})
  });
  emailEmitter.emit("Confirm_Email",{to:email,subject:"Confirm-Email",code,title:"Confirm-Email"})
  return ;
}

export const signup = async (inputs) => {
  const { username, email, password, phone } = inputs;
  const checkEmailExists = await findOne({
    model: UserModel,
    filter: { email },
  });
  if (checkEmailExists) {
    throw ConflictException({ message: "Email Exists" });
  }
  const user = await create({
    model: UserModel,
    data: {username,email,password: await generateHash(password, undefined, HashEnum.Bcrypt),
      phone: await encrypt(phone),provider: ProviderEnum.System,},
  });
  await generateAndSendConfirmEmailOtp(email)
  return user;
};

export const reSendConfirmEmail = async (inputs) =>{
  const {email} = inputs;
  const account= await findOne({
    model:UserModel,
    filter:{email,confirmEmail:{$exists:false},provider:ProviderEnum.System}
  })
  if(!account){
    throw NotFoundException({message:'Fail to find matching account'})
  }
  const remainingTime= await ttl(otpKey(email))
  if(remainingTime>0){
    throw ConflictException({message : `sorry we cannot provide new otp until exits one is expired you can try again later after ${remainingTime}`})
  }
  await generateAndSendConfirmEmailOtp(email)
  return;
}

export const confirmEmail = async (inputs) => {
  const {email, otp } = inputs;
  const account = await findOne({
    model: UserModel,
    filter: { email,confirmEmail:{$exists:false},provider:ProviderEnum.System },
  });
  if (!account) {
    throw NotFoundException({message : 'Fail to find matching account'})
  }
  const hashOtp = await get(otpKey(email))
  if(!hashOtp){
    throw NotFoundException({message : "Expired otp"})
  } 
  if(!await compareHash({plaintext:otp,cipherText:hashOtp})){
    throw ConflictException({message:"Invalid otp"})
  }
  account.confirmEmail= new Date();
  await account.save()
  await deleteKey(await keys(otpKey(email)))
  return;
};

export const confirmLoginOtp = async ({ email, otp }, issuer) => {
  const user = await findOne({
    model: UserModel,
    filter: { email }
  });
  if (!user) {
    throw NotFoundException({ message: "User not found" });
  }
  if (user.loginOtp !== otp) {
    throw BadRequestException({ message: "Invalid OTP" });
  }
  if (user.loginOtpExpire < Date.now()) {
    throw BadRequestException({ message: "OTP expired" });
  }
  user.loginOtp = null;
  user.loginOtpExpire = null;
  await user.save();
  return await createLoginCredentials(user, issuer);
};

export const updatePassword = async (userId, body) => {
  const { oldPassword, newPassword } = body;
  const user = await findById({
    model: UserModel,
    id: userId
  });
  const matchPass = await compareHash({plaintext: oldPassword,cipherText: user.password,algo: HashEnum.Bcrypt});
  if (!matchPass) {
    throw BadRequestException({ message: "Old password is incorrect" });
  }
  const isSameAsOld = await compareHash({plaintext: newPassword,cipherText: user.password,algo: HashEnum.Bcrypt});
  if (isSameAsOld) {
    throw BadRequestException({ message: "New password must be different from the old password" });
  }
  const hashedPassword = await generateHash(newPassword, undefined, HashEnum.Bcrypt);
  user.password = hashedPassword;
  await user.save();
  return { message: "Password updated successfully" };
};

export const forgetPassword = async ({ email }) => {
  const user = await findOne({
    model: UserModel,
    filter: { email }
  });
  if (!user) {
    throw NotFoundException({ message: "User not found" });
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.loginOtp = otp;
  user.loginOtpExpire = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();
  console.log("Reset Password OTP:", otp);
  return {
    message: "OTP sent to email"
  };
};

export const resetPassword = async ({ email, otp, newPassword }) => {
  const user = await findOne({
    model: UserModel,
    filter: { email }
  });
  if (!user) {
    throw NotFoundException({ message: "User not found" });
  }
  if (user.loginOtp !== otp) {
    throw BadRequestException({ message: "Invalid OTP" });
  }
  if (user.loginOtpExpire < Date.now()) {
    throw BadRequestException({ message: "OTP expired" });
  }
  if (!newPassword || typeof newPassword !== "string" || newPassword.trim() === "") {
    throw BadRequestException({ message: "New password must be a valid string" });
  }
  const hashedPassword = await generateHash(newPassword, undefined, HashEnum.Bcrypt);
  user.password = hashedPassword;
  user.loginOtp = null;
  user.loginOtpExpire = null;
  await user.save();
  return {
    message: "Password reset successfully"
  };
};

export const login = async (inputs, issuer) => {
  const { email, password } = inputs;
  const user = await findOne({
    model: UserModel,
    filter: {email,provider: ProviderEnum.System,confirmEmail:{$exists:true}},
  });
  if (!user) {
    throw NotFoundException({ message: "Invalid Credentials" });
  }
  if (user.lockUntil && user.lockUntil > Date.now()) {
  throw BadRequestException({ message: "Account locked. Try again after 5 minutes" });
  }
  const matchPass = await compareHash({plaintext:password, cipherText:user.password, algo:HashEnum.Bcrypt});
  if (!matchPass) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= 5) {
         user.lockUntil = Date.now() + 30 * 1000    }
    await user.save();
    throw NotFoundException({ message: "Invalid Credentials" });
  }
  user.loginAttempts = 0;
  user.lockUntil = null;
  if (user.twoStepVerification) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.loginOtp = otp;
    user.loginOtpExpire = Date.now() + 5 * 60 * 1000;
    await user.save();
    console.log("Login OTP:", otp);
    return {
      message: "OTP sent to email",
      email: user.email
    };
  }
  await user.save();
  return await createLoginCredentials(user, issuer);
};
const verifyGoogleAccount = async (idToken) => {
  const client = new OAuth2Client();
  const ticket = await client.verifyIdToken({
    idToken,
    audience: CLIENT_IDS,
  });
  const payload = ticket.getPayload();
  if (!payload?.email_verified) {
    throw BadRequestException({
      message: "fail to verify this account with google",
    });
  }
  return payload;
};

export const signupWithGmail = async ({ idToken }, issuer) => {
  const payload = await verifyGoogleAccount(idToken);
  const checkUserExist = await findOne({
    model: UserModel,
    filter: { email: payload.email },
  });
  if (checkUserExist) {
    if (checkUserExist.provider == ProviderEnum.System) {
      throw ConflictException({
        message: "Account already exists with diffrent provider",
      });
    }
    const result = await loginWithGmail({ idToken }, issuer);
    return { result, status: 200 };
  }

  const user = await create({
    model: UserModel,
    data: {
      firstName: payload.given_name,
      lastName: payload.family_name,
      email: payload.email,
      profilePic: payload.picture,
      provider: ProviderEnum.Google,
      confirmEmail: new Date(),
    },
  });

  return { result: await createLoginCredentials(user, issuer) };
};
export const loginWithGmail = async ({ idToken }, issuer) => {
  const payload = await verifyGoogleAccount(idToken);

  const user = await findOne({
    model: UserModel,
    filter: { email: payload.email, provider: ProviderEnum.Google },
  });
  if (!user) {
    throw NotFoundException({ message: "Invalid Credentials" });
  }

  return await createLoginCredentials(user, issuer);
};