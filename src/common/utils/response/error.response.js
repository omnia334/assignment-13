import { NODE_ENV } from "../../../../config/config.service.js";

export const globalErrorHandling = (error, req, res, next) => {
  const status = error.cause?.status ?? 500;
  const mood = NODE_ENV == "production";
  const defaultErrorMessage = "something went wrong sever error";
  const displayErrorMessage = error.message || defaultErrorMessage;  
  return res.status(status).json({
    status,
    extra: error?.cause?.extra,
    errorMessage: mood? status == 500 ? defaultErrorMessage : displayErrorMessage : displayErrorMessage,
    stack : mood ? undefined : error.stack,
  });
};
export const ErrorException = ({
  message = "Error",
  status = undefined,
  extra = undefined,
} = {}) => {
  throw new Error(message, { cause: { status, extra } });
};

export const NotFoundException = ({
  message = "NotFoundException",
  extra = undefined,
}) => {
  return ErrorException({ message, status: 404, extra });
};
export const BadRequestException = ({
  message = "BadRequestException",
  extra = undefined,
}) => {
  return ErrorException({ message, status: 400, extra });
};
export const ConflictException = ({
  message = "ConflictException",
  extra = undefined,
}) => {
  return ErrorException({ message, status: 409, extra });
};
export const UnAuthorizedException = ({
  message = "UnAuthorizedException",
  extra = undefined,
}) => {
  return ErrorException({ message, status: 401, extra });
};
export const ForbiddenException = ({
  message = "ForbiddenException",
  extra = undefined,
}) => {
  return ErrorException({ message, status: 403, extra });
};