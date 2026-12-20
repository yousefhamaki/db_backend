import Joi from 'joi';
import { ChangePasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { newPasswordField } from './authFields.validation';

export const changePasswordSchema = Joi.object<ChangePasswordRequestDto>({
  currentPassword: Joi.string().required(),
  newPassword: newPasswordField.invalid(Joi.ref('currentPassword')).messages({
    'any.invalid': 'newPassword must be different from currentPassword',
  }),
}).required();
