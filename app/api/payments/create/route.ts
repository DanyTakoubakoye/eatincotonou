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
    if (order.paymentMethod === 'COD') {
      return NextResponse.json({ error: 'Commande payée à la livraison.' }, { status: 400 });
    }
    if (order.status !== 'PENDING') {
      return NextResponse.json({ error: 'Commande déjà traitée.' }, { status: 400 });
    }

    const [firstname, ...rest] = (order.customerName ?? 'Client').split(' ');
    const lastname = rest.join(' ') || 'Client';

    const transaction = await Transaction.create({
      description: `Commande eatinCotonou ${order.id}`,
      amount: Math.round(order.total),
      currency: { iso: 'XOF' },
      callback_url: `${process.env.NEXTAUTH_URL}/order-confirmation/${order.id}`,
      customer: {
        firstname,
        lastname,
        email: order.customer.email,
        phone_number: { number: order.customerPhone ?? '', country: 'bj' },
      },
    });

    const token = await transaction.generateToken();

    await prisma.payment.updateMany({
      where: { orderId: order.id },
      data: { externalId: String(transaction.id) },
    });

    return NextResponse.json({ url: token.url });
  } catch (error) {
    console.error('Error creating payment:', error);
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 });
  }
}