import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private configService: ConfigService) {
    const clientID = configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = configService.get<string>('GOOGLE_CLIENT_SECRET');
    const backendUrl = configService.get<string>('BACKEND_URL') || 'http://localhost:4000';
    const callbackURL = configService.get<string>('GOOGLE_CALLBACK_URL') || `${backendUrl}/auth/google/callback`;

    if (!clientID || !clientSecret) {
      console.warn('Google OAuth is NOT configured. ClientID or ClientSecret is missing.');
      super({
        clientID: 'MISSING',
        clientSecret: 'MISSING',
        callbackURL,
        scope: ['email', 'profile'],
      });
    } else {
      super({
        clientID,
        clientSecret,
        callbackURL,
        scope: ['email', 'profile'],
      });
    }
  }

  async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any> {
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
