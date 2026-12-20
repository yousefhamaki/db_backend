import { NextFunction, Request, Response } from 'express';
import { ForgotPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { MessageDto } from '../../dtos/auth/message.dto';
import { IService } from '../../interfaces/service.interface';

export class ForgotPasswordController {
  constructor(private readonly service: IService<ForgotPasswordRequestDto, MessageDto>) {}

  handle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.service.use(req.body as ForgotPasswordRequestDto);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  };
}
