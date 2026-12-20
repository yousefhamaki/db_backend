export class ResetTokenDto {
  readonly resetToken: string;

  constructor(resetToken: string) {
    this.resetToken = resetToken;
  }
}
