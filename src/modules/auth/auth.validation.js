import joi from "joi";
import { generalValidationFields } from "../../common/validation.js";

export const login = {
    body: joi.object().keys({
        email: generalValidationFields.email.required(),
        password: generalValidationFields.password.required(),
    }).required(),
};

export const signup = {
    body: login['body'].append({
        username: generalValidationFields.username.required(),
        confirmPassword: generalValidationFields.password.required(),
        phone: generalValidationFields.phone.required(),
    }).required(),
};

export const confirmEmail = {
    body: joi.object().keys({
        email: generalValidationFields.email.required(),
        otp:generalValidationFields.otp.required()
    }).required(),
};

export const reSendConfirmEmail = {
    body: joi.object().keys({
        email: generalValidationFields.email.required(),
    }).required(),
};

export const forgetPassword = {
    body: joi.object().keys({
        email: generalValidationFields.email.required(),
    }).required(),
};

export const resetPassword = {
    body: joi.object().keys({
        email: generalValidationFields.email.required(),
        otp: joi.string().length(6).required(),
        newPassword: generalValidationFields.password.required(),
    }).required(),
};

export const updatePassword = {
    body: joi.object().keys({
        oldPassword: joi.string().required(),
        newPassword: generalValidationFields.password.required(),
    }).required(),
};

