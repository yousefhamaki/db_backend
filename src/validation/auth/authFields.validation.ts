import Joi from 'joi';
import { PASSWORD_RESET } from '../../constants/passwordReset.constants';

/** `userName` is the user's email address, so every endpoint that takes it requires a valid email. */
export const userNameEmailField = Joi.string()
  .trim()
  .email({ tlds: { allow: false } })
  .max(PASSWORD_RESET.MAX_USER_NAME_LENGTH)
  .required();

export const newPasswordField = Joi.string()
  .min(PASSWORD_RESET.MIN_PASSWORD_LENGTH)
  .max(PASSWORD_RESET.MAX_PASSWORD_LENGTH)
  .required();
