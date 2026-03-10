import { redisClient } from "../../DB/redis.connection.js"

export const baseRevokeTokenKey = (userId) =>{
    return `RevokeToken::${userId}`
}
export const revokeTokenKey = ({userId,jti}) =>{
    return `${baseRevokeTokenKey(userId)}::${jti}`
}

export const otpKey = (email) =>{
    return `OTP::User::${email}`
}

export const otpMaxRequestKey = (email) =>{
    return `OTP::User::${email}::Request`
}
export const otpBlockKey = (email) =>{
    return `OTP::User::${email}::Block::Request`
}
export const set = async({key,value,ttl,parse=false} ={}) =>{
    try{
        if(parse){
            value = JSON.stringify(value)
        }
        if(ttl){
            return await redisClient.set(key,value,{PX:ttl * 1000,NX:true})
        }
        await redisClient.set(key,value)
    }catch(error){
        console.log(`Fail to add`); 
    }
}
export const get = async(key,parse=false) =>{
    try{
        return parse ? JSON.parse(await redisClient.get(key) ?? ''): await redisClient.get(key)
    }catch(error){
        console.log(`Fail to add`);
        
    }
}
export const update = async({key,value,ttl} ={}) =>{
    try{
        if(!await redisClient.exists(key)){
            return await set({key,value,ttl})
        }
        
    }catch(error){
        console.log(`Fail in redis update operation ${error}`);
        
    }
}

export const increment = async(key) =>{
    try{
        if(!await redisClient.EXISTS(key)){
            return 0 ;      
        }
        return redisClient.incr(key)
    }catch(error){
        console.log(`Fail in redis update operation ${error}`);
        
    }
}

export const ttl = async(key) =>{
    try{
        return await redisClient.ttl(key)
        
    }catch(error){
        console.log(`Fail in redis ttl operation ${error}`);
        
    }
}
export const exists = async(key) =>{
    try{
        return await redisClient.exists(key)
        
    }catch(error){
        console.log(`Fail in redis exists operation ${error}`);
        
    }
}
export const expire = async({key,ttl} = {}) =>{
    try{
        return await redisClient.expire(key)
        
    }catch(error){
        console.log(`Fail in redis add-expire operation ${error}`);
        
    }
}

export const mGet = async(keys = []) =>{
    try{
        if(!keys.length) return 0;
        return await redisClient.mGet(keys)
        
    }catch(error){
        console.log(`Fail in redis mGet operation ${error}`);
        
    }
}

export const keys = async(prefix) =>{
    try{
        return await redisClient.keys(`${prefix}*`)
        
    }catch(error){
        console.log(`Fail in redis keys operation ${error}`);
        
    }
}

export const deleteKey = async(key) =>{
    try{
        if(!key.length) return 0;
        return await redisClient.del(key)
        
    }catch(error){
        console.log(`Fail in redis dell operation ${error}`);
        
    }
}