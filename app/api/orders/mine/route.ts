import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: { customer: { email: session.user.email } },
      orderBy: { createdAt: 'desc' },
      include: {
        restaurant: { select: { name: true } },
        items: { include: { meal: { select: { name: true } } } },
      },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Erreur chargement commandes :', error);
    return NextResponse.json({ error: 'Impossible de charger les commandes.' }, { status: 500 });
  }
}