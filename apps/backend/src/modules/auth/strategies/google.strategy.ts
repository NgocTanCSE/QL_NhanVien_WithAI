import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Tính options TRƯỚC khi gọi super(): parameter property (`private configService`)
// bị TS emit thành gán `this.configService = ...` TRƯỚC `super()` → V8
// ReferenceError "Must call super constructor before accessing 'this'" (TDZ)
// làm AppModule không khởi động được. Vì vậy: không dùng parameter property,
// constructor nhận configService thường, options tính thành biến local rồi
// truyền vào ĐẦU constructor qua super(options), chỉ gán field SAU super().
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private configService: ConfigService;

  constructor(configService: ConfigService) {
    const clientID = configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = configService.get<string>('GOOGLE_CLIENT_SECRET');
    const backendUrl =
      configService.get<string>('BACKEND_URL') || 'http://localhost:4000';
    const callbackURL =
      configService.get<string>('GOOGLE_CALLBACK_URL') ||
      `${backendUrl}/auth/google/callback`;

    // Statement trước super() là hợp lệ (chỉ không được đụng `this`).
    const options =
      clientID && clientSecret
        ? { clientID, clientSecret, callbackURL, scope: ['email', 'profile'] }
        : null;
    if (!options) {
      console.warn(
        'Google OAuth is NOT configured. ClientID or ClientSecret is missing.',
      );
    }
    super(
      options ?? {
        clientID: 'MISSING',
        clientSecret: 'MISSING',
        callbackURL,
        scope: ['email', 'profile'],
      },
    );
    this.configService = configService;
  }

  validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): void {
    const { name, emails, photos, id } = profile;
    const user = {
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      fullName: `${name.familyName} ${name.givenName}`.trim() || name.givenName,
      picture: photos[0]?.value,
      googleId: id,
      accessToken,
    };
    done(null, user);
  }
}
