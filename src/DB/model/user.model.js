import mongoose from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums/index.js";


const userSchema = new mongoose.Schema({
    firstName:{
    type:String,
    required: [true , 'firstName is mandatory'],
    minLength:2,
    maxLength:25   
    },
    lastName:{
    type:String,
    required: [true , 'lastName is mandatory'],
    minLength:2,
    maxLength:25   
    },
    email:{
    type:String,
    required: true ,
    unique:true  
    },
    password:{type:String ,required:true},
    phone:String,
    DOB:Date,
    gender:{
    type:Number ,
    enum:Object.values(GenderEnum),
    default:GenderEnum.Female},
    provider:{
    type:Number ,
    enum: Object.values(ProviderEnum),
    default: ProviderEnum.System},
    role:{
    type:Number ,
    enum: Object.values(RoleEnum),
    default: RoleEnum.User},
    loginAttempts:{
    type:Number,
    default:0},
    lockUntil:{
    type:Date},
    twoStepVerification:{
    type:Boolean,
    default:false},
    loginOtp:String,
    loginOtpExpire:Date,
    confirmEmail:Date,
    deleteAfter:{
    type:Date,
    default:Date.now},
    profilePicture : String,
    profileCoverPicture : [String],
    changeCredentialsTime:Date,
    galleryImages: { type: [String], default: [] },
    deleteAfter:{
    type:Date,
    default:Date.now},
    profileVisitCount: {
    type: Number,
    default: 0
}

},{
    collection:"Route_Users",
    timestamps:true,
    strict:true,
    strictQuery:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true},

})
userSchema.index(
    { deleteAfter: 1 },
    {expireAfterSeconds: 60 }
);

userSchema.virtual('username').set(function(value){
    const [firstName, lastName] = value?.split(' ') || [];
    this.set({firstName,lastName})
}).get(function(){
    return this.firstName + " " + this.lastName
})



export const UserModel = mongoose.models.User  || mongoose.model("User" , userSchema)