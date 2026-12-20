import { NextFunction, Request, Response } from 'express';
import { ResetPasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { MessageDto } from '../../dtos/auth/message.dto';
import { IService } from '../../interfaces/service.interface';

export class ResetPasswordController {
  constructor(private readonly service: IService<ResetPasswordRequestDto, MessageDto>) {}

  handle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.service.use(req.body as ResetPasswordRequestDto);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  };
}
