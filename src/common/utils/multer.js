import { randomUUID } from "node:crypto";
import multer from "multer"
import { resolve } from "node:path";
import { existsSync, mkdirSync } from "node:fs";

export const fieldValidation = {
    image: ['image/jpeg','image/png'],
    video : ['video/mp4']
}
export const upload = ({customPath = "general" , validation = [],size=5}= {}) => {
    const storage = multer.diskStorage({
        destination: function(req,file,cb){
            let fullPath = resolve(`./uploads/${customPath}`)
            if(!existsSync(fullPath)){
                mkdirSync(fullPath, { recursive: true })
            }
            cb(null,fullPath)
        },
        filename : function(req,file,cb){
            console.log(file);
            const uniqueFileName = randomUUID()+ "_" + file.originalname
            file.finalPath = `uploads/${customPath}/${uniqueFileName}`
            cb(null,uniqueFileName) 
        }
    })
    const fileFilter = function(req,file,cb){
        if(!validation.includes(file.mimetype)){
            return cb(new Error (`Invalid File Format ${validation}`,{cause:{status:400}}),false)
        }
        return cb(null,true)
    }
    
    return multer({dest:'./temp',fileFilter,storage,limits: {fileSize: size * 1024 * 1024}})
}