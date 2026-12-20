import Joi from 'joi';
import { PASSWORD_RESET } from '../../constants/passwordReset.constants';
import { VerifyResetCodeRequestDto } from '../../dtos/auth/authRequest.dto';
import { userNameEmailField } from './authFields.validation';

export const verifyResetCodeSchema = Joi.object<VerifyResetCodeRequestDto>({
  userName: userNameEmailField,
  code: Joi.string()
    .trim()
    .pattern(new RegExp(`^\\d{${PASSWORD_RESET.CODE_LENGTH}}$`))
    .required(),
}).required();
