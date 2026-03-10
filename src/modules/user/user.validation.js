import joi from "joi";
import { generalValidationFields } from "../../common/validation.js";
import { fieldValidation } from "../../common/utils/multer.js";

export const shareProfile = {
    params:joi.object().keys({
        userId :generalValidationFields.id.required()
    }).required()
}

export const profilePicture = {
    file : generalValidationFields.file(fieldValidation.image).required()
}

export const coverPicture = {
    files : joi.array().items(generalValidationFields.file(fieldValidation.image).required()).min(1).max(2).required()
}

export const profileAttachments = {
    files : joi.object().keys({
        coverImage: joi.array().items(generalValidationFields.file(fieldValidation.image).required()).min(1).max(2).required(),
        profileImage: joi.array()
        .ordered(generalValidationFields.file(fieldValidation.image).required()).length(1).required(),
    }).required()
}
