import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema({
    userId:{type:mongoose.Types.ObjectId,ref:"User",required:true},
    jwtid:{type:String , required:true},
    expiresIn:{type:Date,required:true}
},{
    timestamps:true
})
tokenSchema.index("expiresIn",{expireAfterSeconds:0});
export const TokenModel = mongoose.models.Token || mongoose.model("token",tokenSchema)