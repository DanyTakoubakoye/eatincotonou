import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Transaction } from '@/lib/fedapay';

// Appelé directement par FedaPay, donc sans session utilisateur.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('Webhook FedaPay reçu :', body?.name);

    const transactionId = body?.entity?.id ?? body?.id;
    if (transactionId === undefined || transactionId === null) {
      return NextResponse.json({ error: 'Identifiant de transaction manquant.' }, { status: 400 });
    }

    // On ne fait pas confiance au contenu du webhook :
    // on demande l'état réel de la transaction à FedaPay.
    const transaction = await Transaction.retrieve(String(transactionId));

    if (transaction.status !== 'approved') {
      return NextResponse.json({ received: true, status: transaction.status });
    }

    const payment = await prisma.payment.findFirst({
      where: { externalId: String(transaction.id) },
    });
    if (!payment) {
      return NextResponse.json({ error: 'Paiement introuvable.' }, { status: 404 });
    }

    const order = await prisma.order.findUnique({ where: { id: payment.orderId } });
    if (order && order.status !== 'CONFIRMED') {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: payment.orderId },
          data: { status: 'CONFIRMED', confirmedAt: new Date() },
        }),
        prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'SUCCESS' },
        }),
      ]);
    }

    return NextResponse.json({ received: true, status: 'approved' });
  } catch (error) {
    console.error('Erreur webhook FedaPay :', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}