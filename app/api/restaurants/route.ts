import { NextRequest, NextResponse } from 'next/server';
import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const APPETITE_LEVELS = ['LEGER', 'CONSISTANT'] as const;
const FLAVOR_PROFILES = ['SUCRE', 'SALE', 'EPICE', 'MIX'] as const;
const CUISINES = ['LOCAL', 'INDIAN', 'CHINESE', 'ITALIAN', 'EUROPEAN', 'AFRICAN_OTHER'] as const;

const TOP_MEALS_LIMIT = 3;

// Commandes prises en compte dans le classement : confirmées et toutes les étapes suivantes.
// Exclues : PENDING (non confirmée), CANCELLED et FAILED.
const RANKED_ORDER_STATUSES: OrderStatus[] = [
    'CONFIRMED',
    'PREPARING',
    'READY',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
];

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
    return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const appetiteLevel = pick(searchParams.get('appetiteLevel'), APPETITE_LEVELS);
        const flavorProfile = pick(searchParams.get('flavorProfile'), FLAVOR_PROFILES);
        const cuisine = pick(searchParams.get('cuisine'), CUISINES);

        // Plats disponibles correspondant aux filtres
        const mealWhere: Prisma.MealWhereInput = {
            isAvailable: true,
            ...(appetiteLevel && { appetiteLevel }),
            ...(flavorProfile && { flavorProfile }),
            ...(cuisine && { cuisine }),
        };

        // Restaurants ouverts, avec leurs plats correspondant aux filtres
        const restaurants = await prisma.restaurant.findMany({
            where: {
                status: 'OPEN',
                meals: { some: mealWhere },
            },
            select: {
                id: true,
                name: true,
                description: true,
                logo: true,
                bannerImage: true,
                address: true,
                city: true,
                rating: true,
                reviewCount: true,
                openTime: true,
                closeTime: true,
                meals: {
                    where: mealWhere,
                    select: {
                        id: true,
                        name: true,
                        image: true,
                        price: true,
                        discountPrice: true,
                        appetiteLevel: true,
                        cuisine: true,
                        flavorProfile: true,
                        rating: true,
                        reviewCount: true,
                        createdAt: true,
                    },
                },
            },
            orderBy: { rating: 'desc' },
        });

        // Quantités commandées par plat, sur les commandes confirmées ou plus avancées
        const mealIds = restaurants.flatMap((r) => r.meals.map((m) => m.id));
        const orderedQuantities =
            mealIds.length === 0
                ? []
                : await prisma.orderItem.groupBy({
                      by: ['mealId'],
                      where: {
                          mealId: { in: mealIds },
                          order: { status: { in: RANKED_ORDER_STATUSES } },
                      },
                      _sum: { quantity: true },
                  });

        const quantityByMeal = new Map<string, number>(
            orderedQuantities.map((row) => [row.mealId, row._sum.quantity ?? 0])
        );

        const result = restaurants.map(({ meals, ...restaurant }) => {
            const topMeals = meals
                .map((meal) => ({
                    ...meal,
                    orderedQuantity: quantityByMeal.get(meal.id) ?? 0,
                }))
                .sort(
                    (a, b) =>
                        // 1. Quantité commandée (les plats sans commande passent après)
                        b.orderedQuantity - a.orderedQuantity ||
                        // 2. Note du plat
                        b.rating - a.rating ||
                        // 3. Ordre d'ajout (premiers plats disponibles)
                        a.createdAt.getTime() - b.createdAt.getTime()
                )
                .slice(0, TOP_MEALS_LIMIT)
                .map(({ createdAt: _createdAt, ...meal }) => meal);

            return { ...restaurant, topMeals };
        });

        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error('Error fetching restaurants:', error);
        return NextResponse.json(
            { error: 'Failed to fetch restaurants' },
            { status: 500 }
        );
    }
}
