import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Frais de livraison fixes, en XOF. Calcules ici, jamais recus du navigateur.
const DELIVERY_FEE = 500;

// Paiements en ligne : la commande reste PENDING jusqu'a confirmation FedaPay
const ONLINE_METHODS = ['CARD', 'MOOV', 'MTN'];

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: NextRequest) {
  try {
    // 1. Utilisateur connecte ?
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Lecture et validation des donnees envoyees
    const body = await request.json();
    const {
      fullName,
      phone,
      address,
      city,
      deliveryNotes,
      paymentMethod,
      items,
    } = body ?? {};

    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return badRequest('Nom invalide.');
    }
    if (typeof phone !== 'string' || !/^\+?[0-9\s]{8,20}$/.test(phone.trim())) {
      return badRequest('Numéro de téléphone invalide.');
    }
    if (typeof address !== 'string' || address.trim().length < 5) {
      return badRequest('Adresse de livraison invalide.');
    }
    if (typeof city !== 'string' || city.trim() === '') {
      return badRequest('Ville de livraison manquante.');
    }
    if (paymentMethod !== 'COD' && !ONLINE_METHODS.includes(paymentMethod)) {
      return badRequest('Mode de paiement invalide.');
    }
    if (!Array.isArray(items) || items.length === 0) {
      return badRequest('Le panier est vide.');
    }
    for (const item of items) {
      if (
        typeof item?.mealId !== 'string' ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return badRequest('Article du panier invalide.');
      }
    }

    // 3. Utilisateur en base
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 4. Quantites par plat (en cas de doublon dans le panier)
    const quantityByMeal = new Map<string, number>();
    for (const item of items) {
      quantityByMeal.set(
        item.mealId,
        (quantityByMeal.get(item.mealId) ?? 0) + item.quantity
      );
    }
    for (const quantity of quantityByMeal.values()) {
      if (quantity > 20) {
        return badRequest('Quantité maximale dépassée pour un plat.');
      }
    }

    // 5. Plats recuperes depuis la base : prix, disponibilite, restaurant
    const mealIds = [...quantityByMeal.keys()];
    const meals = await prisma.meal.findMany({
      where: { id: { in: mealIds } },
    });

    if (meals.length !== mealIds.length) {
      return NextResponse.json(
        { error: 'Un ou plusieurs plats sont introuvables.' },
        { status: 404 }
      );
    }
    if (meals.some((meal) => !meal.isAvailable)) {
      return badRequest('Un ou plusieurs plats ne sont plus disponibles.');
    }

    const restaurantIds = new Set(meals.map((meal) => meal.restaurantId));
    if (restaurantIds.size !== 1) {
      return badRequest('Un panier ne peut contenir que les plats d’un seul restaurant.');
    }
    const restaurantId = meals[0].restaurantId;

    // 6. Calcul des montants cote serveur
    const mealById = new Map(meals.map((meal) => [meal.id, meal]));
    const lines = mealIds.map((mealId) => {
      const meal = mealById.get(mealId)!;
      return {
        mealId,
        quantity: quantityByMeal.get(mealId)!,
        priceAtOrderTime: Math.round(meal.discountPrice ?? meal.price),
      };
    });

    const subtotal = lines.reduce(
      (sum, line) => sum + line.priceAtOrderTime * line.quantity,
      0
    );
    const total = subtotal + DELIVERY_FEE;

    // 7. Commande + articles + paiement, dans une seule transaction
    const isCod = paymentMethod === 'COD';
    const method = paymentMethod as 'COD' | 'CARD' | 'MOOV' | 'MTN';

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          customerId: user.id,
          restaurantId,
          customerName: fullName.trim(),
          customerPhone: phone.trim(),
          deliveryAddress: address.trim(),
          deliveryCity: city.trim(),
          deliveryNotes:
            typeof deliveryNotes === 'string' ? deliveryNotes.trim() : '',
          paymentMethod: method,
          subtotal,
          deliveryFee: DELIVERY_FEE,
          total,
          // COD : confirmee tout de suite. En ligne : attend le paiement.
          status: isCod ? 'CONFIRMED' : 'PENDING',
          confirmedAt: isCod ? new Date() : null,
          items: { create: lines },
        },
      });

      await tx.payment.create({
        data: {
          orderId: created.id,
          method,
          status: 'PENDING',
          amount: total,
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        message: 'Order created successfully',
        orderId: order.id,
        total,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}