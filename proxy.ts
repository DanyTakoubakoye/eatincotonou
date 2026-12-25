import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import type { JWT } from 'next-auth/jwt';

export default withAuth(
    function proxy() {
        return NextResponse.next();
    },
    {
        callbacks: {
            authorized: ({ token }: { token: JWT | null }) => !!token,
        },
    }
);

export const config = {
    matcher: [
        '/restaurants/:path*',
        '/checkout/:path*',
        '/orders/:path*',
        '/dashboard/:path*',
    ],
};