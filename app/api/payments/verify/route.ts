import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Transaction } from '@/lib/fedapay';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await request.json();
    if (typeof orderId !== 'string') {
      return NextResponse.json({ error: 'orderId manquant.' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });
    if (!order) {
      return NextResponse.json({ error: 'Commande introuvable.' }, { status: 404 });
    }
    if (order.customer.email !== session.user.email) {
      return NextResponse.json({ error: 'Accès refusé.' }, { status: 403 });
    }

    if (order.status === 'CONFIRMED') {
      return NextResponse.json({ status: 'CONFIRMED' });
    }

    const payment = await prisma.payment.findUnique({ where: { orderId: order.id } });
    if (!payment?.externalId) {
      return NextResponse.json({ error: 'Aucune transaction FedaPay liée.' }, { status: 400 });
    }

    // Vérification directe auprès de FedaPay
    const transaction = await Transaction.retrieve(payment.externalId);

    if (transaction.status === 'approved') {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: { status: 'CONFIRMED', confirmedAt: new Date() },
        }),
        prisma.payment.update({
          where: { orderId: order.id },
          data: { status: 'SUCCESS' },
        }),
      ]);
      return NextResponse.json({ status: 'CONFIRMED' });
    }

    return NextResponse.json({ status: transaction.status ?? 'unknown' });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return NextResponse.json({ error: 'Failed to verify payment' }, { status: 500 });
  }
}