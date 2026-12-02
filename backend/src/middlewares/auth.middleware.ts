import type { RequestHandler } from 'express';

import { UnauthorizedError } from '@/errors';
import type { PublicUser } from '@/models';
import { getAuthenticatedUser } from "@/services/auth.service";

declare global {
    namespace Express {
        interface Request {
            user?: PublicUser;
        }
    }
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
    const match = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) throw new UnauthorizedError("Authentication required", "MISSING_TOKEN");

    req.user = await getAuthenticatedUser({ token: match[1] });
    next();
};