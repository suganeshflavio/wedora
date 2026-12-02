import type { Request, Response } from 'express';
import type {
  OtpRequestInput,
  OtpVerifyInput,
  PasswordLoginInput,
} from '@wedora/validation';
import { env } from '../../config/env';
import { ACCESS_COOKIE_NAME } from '../../middlewares/auth.middleware';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as PasswordLoginInput;
    const result = await this.authService.loginWithPassword(body);

    res.cookie(ACCESS_COOKIE_NAME, result.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });

    sendSuccess(res, result);
  };

  logout = async (_req: Request, res: Response): Promise<void> => {
    res.clearCookie(ACCESS_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
    });
    sendSuccess(res, { loggedOut: true });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const principal = await this.authService.getPrincipalProfile(req.auth.userId);
    sendSuccess(res, principal);
  };

  requestOtp = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as OtpRequestInput;
    const result = await this.authService.requestMobileOtp(body, req.ip);
    sendSuccess(res, result);
  };

  verifyOtp = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as OtpVerifyInput;
    const result = await this.authService.verifyMobileOtp(body);

    res.cookie(ACCESS_COOKIE_NAME, result.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });

    sendSuccess(res, result);
  };
}
