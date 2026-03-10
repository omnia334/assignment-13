import { Router } from 'express'
import {  confirmLoginOtp, forgetPassword, login, reSendConfirmEmail, resetPassword, signup, updatePassword } from './auth.service.js';
import { successResponse } from '../../common/utils/response/index.js';
import * as validators from "./auth.validation.js";
import { validation } from '../../middleware/validation.middleware.js';
import { authentication } from '../../middleware/authentication.middleware.js';
const router = Router(); 

router.post("/signup",validation(validators.signup), async (req, res, next) => {
    const account = await signup(req.body)
    return successResponse({res,status:201,data:{account}})
})
router.post("/login",validation(validators.login), async (req, res, next) => {
    const account = await login(req.body , `${req.protocol}://${req.host}`)
    return successResponse({res,data:{account}})
})
router.post("/login-otp", async (req, res, next) => {
    const account = await confirmLoginOtp(req.body,`${req.protocol}://${req.host}`);
    return successResponse({res,data: { account }});
});

router.put("/update-password",authentication(),validation(validators.updatePassword),async (req, res, next) => {
    const result = await updatePassword(req.user._id,req.body)
    return successResponse({ res, data: result })
})
router.post("/forget-password",validation(validators.forgetPassword),async (req, res, next) => {
    const result = await forgetPassword(req.body)
    return successResponse({ res, data: result })
})
router.post("/reset-password",validation(validators.resetPassword),async (req, res, next) => {
    const result = await resetPassword(req.body)
    return successResponse({ res, data: result })
})

router.patch("/resend-confirm-email",validation(validators.reSendConfirmEmail), async (req, res, next) => {
    const account = await reSendConfirmEmail(req.body)
    return successResponse({res})
})

router.post("/signup/gmail", async (req, res, next) => {
    const { result, status = 201 } = await signupWithGmail(req.body,`${req.protocol}://${req.host}`,);
    return successResponse({res,message: "Done",status,data: { result },});
});

router.post("/login/gmail", async (req, res, next) => {
    const account = await loginWithGmail(req.body,`${req.protocol}://${req.host}`,);
    return successResponse({res,message: "Done",status: 200,data: { account },});
});



export default router