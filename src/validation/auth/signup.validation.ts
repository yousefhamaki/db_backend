import Joi from 'joi';
import { userNameEmailField } from './authFields.validation';

const optionalText = (max: number) => Joi.string().trim().max(max).allow('', null);

// Column sizes of USERS: FULL_NAME 50, MOBILE 15, COUNTRY 3. The password keeps the old rule (just required).
// `.required()` on the object itself: a request without a JSON Content-Type leaves req.body undefined.
export const signupSchema = Joi.object({
  userName: userNameEmailField,
  password: Joi.string().required(),
  fullName: optionalText(50),
  mobile: optionalText(15),
  country: optionalText(3),
}).required();
