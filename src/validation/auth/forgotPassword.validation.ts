import Joi from 'joi';
import { ForgotPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { userNameEmailField } from './authFields.validation';

export const forgotPasswordSchema = Joi.object<ForgotPasswordRequestDto>({
  userName: userNameEmailField,
}).required();
