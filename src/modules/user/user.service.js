import { ACCESS_EXPIRE_IN, ACCESS_TOKEN_EXPIRE_IN, REFRESH_EXPIRE_IN, REFRESH_TOKEN_EXPIRE_IN } from '../../../config/config.service.js';
import { LogoutEnum } from '../../common/enums/security.enum.js';
import { createLoginCredentials } from '../../common/utils/security/token.security.js'
import { createOne, deleteMany, findOne } from '../../DB/database.service.js'
import { UserModel } from '../../DB/index.js'
import { TokenModel } from '../../DB/model/token.model.js';
import path from "path"; 
import fs from "fs";
import { baseRevokeTokenKey, deleteKey, keys, revokeTokenKey, set } from '../../common/services/redis.service.js';
import { ConflictException } from '../../common/utils/response/error.response.js';


export const profile   = async (user,userId)=>{
    const data = userId ? await findOne({
        model:UserModel,
        filter:{
            _id:userId
        },
        select :"firstName  lastName  username   email  phone  picture"
    }): user;
    return data
}

export const shareProfile   = async (userId)=>{
    const profile = await findOne({
        model:UserModel,
        filter:{
            _id:userId
        },
        select :"firstName  lastName  username   email  phone  picture"
    })
    return profile
}

export const profilePicture = async(file,user) =>{
    if (user.profilePicture) {
        if (!user.galleryImages) user.galleryImages = [];
        user.galleryImages.push(user.profilePicture);
    }
    user.profilePicture = file.finalPath;
    console.log(file);
    await user.save();
    return user
}
export const coverPicture = async(files,user) =>{
    if (!files || !Array.isArray(files) || files.length === 0) {
        throw new Error("No files uploaded");
    }
    const existingCount = user.profileCoverPicture?.length || 0;
    const newCount = files.length;
    if (existingCount + newCount !== 2) {
    throw new Error(
        `You must have exactly 2 cover images. Currently have ${existingCount}, trying to add ${newCount}.`
    );
}
    user.profileCoverPicture = [
        ...(user.profileCoverPicture || []),
        ...files.map(f => f.finalPath)
    ];
    await user.save();
    return user
}

export const removeProfilePicture = async (user) => {
    if (!user.profilePicture) {
        throw new Error("No profile picture to delete.");
    }
    const filePath = path.join(process.cwd(), user.profilePicture);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath); 
    }
    user.profilePicture = null;
    await user.save();
    return user;
};

export const rotateToken   = async (user,{sub,jti,iat},issuer)=>{ 
    // if((iat+ACCESS_TOKEN_EXPIRE_IN)*1000 >= Date.now() + (3000)){
    //     throw ConflictException({message:"Current access token still valid"})
    // } 
    await set({
            key:revokeTokenKey({userId:sub,jti}),
            value:jti,
            ttl:iat+REFRESH_TOKEN_EXPIRE_IN})

    return await createLoginCredentials(user,issuer)
}

export const logout = async({flag},user,{jti,iat,sub}) => {
    let status = 200
    switch(flag){
        case LogoutEnum.All:
            user.changeCredentialsTime = new Date(Date.now())
            await user.save()
            await deleteKey(await keys(baseRevokeTokenKey(sub)))
            break;
        default:
        await set({
            key:revokeTokenKey({userId:sub,jti}),
            value:jti,
            ttl:iat+REFRESH_TOKEN_EXPIRE_IN})
        status = 201
        break;
    }
    return status
}

export const profileVisitCountService = async (userId, currentUser) => {
    const user = await findOne({
        model: UserModel,
        filter: { _id: userId }
    });
    if (!user) {
        throw new Error("User not found");
    }
    user.profileVisitCount += 1;
    await user.save();
    if (currentUser.role === 0) { 
        return user.profileVisitCount;
    }
    return "Visit counted";
};