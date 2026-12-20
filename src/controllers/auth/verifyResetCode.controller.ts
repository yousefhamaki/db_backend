import { NextFunction, Request, Response } from 'express';
import { VerifyResetCodeRequestDto } from '../../dtos/auth/authRequest.dto';
import { ResetTokenDto } from '../../dtos/auth/resetToken.dto';
import { IService } from '../../interfaces/service.interface';

export class VerifyResetCodeController {
  constructor(private readonly service: IService<VerifyResetCodeRequestDto, ResetTokenDto>) {}

  handle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.service.use(req.body as VerifyResetCodeRequestDto);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  };
}
