import Joi from 'joi';
import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { ResetPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { newPasswordField } from './authFields.validation';

export const resetPasswordSchema = Joi.object<ResetPasswordRequestDto>({
  resetToken: Joi.string()
    .trim()
    .hex()
    .length(PASSWORD_RESET.RESET_TOKEN_BYTES * 2)
    .required(),
  newPassword: newPasswordField,
}).required();
