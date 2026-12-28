import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import type { JWT } from 'next-auth/jwt';

export default withAuth(
    function proxy() {
        return NextResponse.next();
    },
    {
        // Renvoyer vers notre page de connexion (et non /api/auth/signin de NextAuth),
        // avec ?callbackUrl=<page demandée>.
        pages: {
            signIn: '/login',
        },
        callbacks: {
            authorized: ({ token }: { token: JWT | null }) => !!token,
        },
    }
);

export const config = {
    matcher: [
        '/checkout/:path*',
        '/orders/:path*',
        '/dashboard/:path*',
    ],
};