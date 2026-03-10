import { Router } from "express";
import { coverPicture, logout, profile, profilePicture, profileVisitCountService, removeProfilePicture, rotateToken, shareProfile } from "./user.service.js";
import { successResponse } from "../../common/utils/response/success.response.js";
import { TokenTypeEnum } from "../../common/enums/security.enum.js";
import { authentication, validation } from "../../middleware/index.js";
import * as validators from './user.validation.js'
import { fieldValidation, upload } from "../../common/utils/multer.js";
const router=Router()

router.get("/" ,authentication(), async (req,res,next)=>{
    const account  = await profile(req.user,req.params.userId)
    return successResponse({res,data:{account}})
})

router.get("/:userId/share-profile",validation(validators.shareProfile) ,authentication(), async (req,res,next)=>{
    const account  = await shareProfile(req.params.userId)
    return successResponse({res,data:{account}})
})

router.patch('/profile-picture',authentication(),upload({customPath: "user/images",validation: fieldValidation.image,size: 10
    }).single("attachment"),validation(validators.profilePicture),
    async (req, res, next) => {
    try {
        const account = await profilePicture(req.file, req.user);
        console.log("Uploaded file:", req.file);
        return successResponse({ res, data: { account } });
    } catch (error) {
        return res.status(400).json({status: 400,errorMessage: error.message});
    }
    }
);

router.patch('/profile-cover-picture',
    authentication(),upload( {customPath :"user/images",validation:fieldValidation.image,size:10
    }).array("attachments",2),validation(validators.coverPicture),async(req,res,next) =>{
        try {
            const account = await coverPicture(req.files, req.user);
            return successResponse({ res, data: { account } });
        } catch (err) {
            return res.status(400).json({ status: 400, message: err.message });
        }
})

router.delete('/profile-picture',authentication(),async (req, res, next) => {
    try {
        const account = await removeProfilePicture(req.user);
        return successResponse({ res, data: { account }, message: "Profile picture removed successfully." });
    } catch (error) {
        return res.status(400).json({ status: 400, errorMessage: error.message });
    }
}
);

router.get("/rotate" ,authentication(TokenTypeEnum.refresh), async (req,res,next)=>{
    const account  = await rotateToken(req.user , `${req.protocol}://${req.host}`)
    return successResponse({res,data:{account}})
})

router.post("/logout",authentication(), async(req,res,next) => {
    const status = await logout(req.body,req.user,req.decode)
    return successResponse({res,status})

})

router.get("/:userId/profile-visit",authentication(),async (req, res, next) => {
        const result = await profileVisitCountService(
            req.params.userId,
            req.user
        );
        return successResponse({ res, data: { result } });
    }
);

export default router