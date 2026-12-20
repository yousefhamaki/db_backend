const { Router } = require('express');
const ctrl = require('../controllers/auth.controller');
const { ValidationMiddleware } = require('../middleware/validation.middleware');
const { signupSchema } = require('../validation/auth/signup.validation');

const router = Router();

// userName is the user's email address, so signup rejects anything that is not a valid email.
router.post('/signup', ValidationMiddleware.validate(signupSchema, 'body'), ctrl.signup);
router.post('/verify-email', ctrl.verifyEmail);
router.post('/login', ctrl.login);
router.post('/refresh', ctrl.refresh);
router.post('/logout', ctrl.logout);

module.exports = router;
