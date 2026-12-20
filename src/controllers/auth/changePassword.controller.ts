import { NextFunction, Request, Response } from 'express';
import { ChangePasswordRequestDto } from '../../dtos/auth/authRequest.dto';
import { MessageDto } from '../../dtos/auth/message.dto';
import { ChangePasswordInput } from '../../interfaces/passwordReset.interface';
import { IService } from '../../interfaces/service.interface';

export class ChangePasswordController {
  constructor(private readonly service: IService<ChangePasswordInput, MessageDto>) {}

  handle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.service.use({
        userId: req.user!.userId,
        body: req.body as ChangePasswordRequestDto,
      });
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  };
}
