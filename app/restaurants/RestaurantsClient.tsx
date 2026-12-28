'use client';

import { useState, useEffect } from 'react';
import { useCartStore } from '@/store/cartStore';

interface TopMeal {
    id: string;
    name: string;
    image: string | null;
    price: number;
    discountPrice: number | null;
    appetiteLevel: string;
    cuisine: string;
    flavorProfile: string;
    rating: number;
    reviewCount: number;
    orderedQuantity: number;
}

interface Restaurant {
    id: string;
    name: string;
    description: string | null;
    logo: string | null;
    bannerImage: string | null;
    address: string;
    city: string;
    rating: number;
    reviewCount: number;
    openTime: string;
    closeTime: string;
    topMeals: TopMeal[];
}

export default function RestaurantsClient({ initialAppetiteLevel }: { initialAppetiteLevel: string }) {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [loading, setLoading] = useState(true);
    const [appetiteLevel, setAppetiteLevel] = useState<string>(initialAppetiteLevel); // LEGER ou CONSISTANT
    const [flavorProfile, setFlavorProfile] = useState<string>(''); // SUCRE, SALE, EPICE, MIX
    const [cuisine, setCuisine] = useState<string>(''); // LOCAL, INDIAN, etc
    const addToCart = useCartStore((state) => state.addToCart);

    const hasFilters = Boolean(appetiteLevel || flavorProfile || cuisine);

    // Charger les restaurants et leurs meilleurs plats
    useEffect(() => {
        const controller = new AbortController();

        const fetchRestaurants = async () => {
            setLoading(true);
            try {
                const params = new URLSearchParams();
                if (appetiteLevel) params.append('appetiteLevel', appetiteLevel);
                if (flavorProfile) params.append('flavorProfile', flavorProfile);
                if (cuisine) params.append('cuisine', cuisine);

                const response = await fetch(`/api/restaurants?${params.toString()}`, {
                    signal: controller.signal,
                });
                const data = await response.json();

                if (Array.isArray(data)) {
                    setRestaurants(data);
                } else {
                    console.error('API did not return an array:', data);
                    setRestaurants([]);
                }
            } catch (error) {
                if ((error as Error).name === 'AbortError') return;
                console.error('Error fetching restaurants:', error);
                setRestaurants([]);
            }
            setLoading(false);
        };

        fetchRestaurants();
        return () => controller.abort();
    }, [appetiteLevel, flavorProfile, cuisine]);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 md:mb-4">Qu&apos;avez vous envie de manger</h1>
                    <p className="text-gray-600">Filtre par appétit, saveur ou cuisine</p>
                </div>
            </div>

            {/* Filters */}
            <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
                <div className="bg-white rounded-lg shadow p-4 md:p-6 mb-6 md:mb-8">
                    <h2 className="text-xl font-bold mb-4 md:mb-6">Filtres</h2>

                    {/* Appetite Level - LÉGER vs CONSISTANT */}
                    <div className="mb-6">
                        <h3 className="font-bold mb-3">Appétit</h3>
                        <div className="flex flex-wrap gap-3 md:gap-4">
                            <button
                                onClick={() => setAppetiteLevel(appetiteLevel === 'LEGER' ? '' : 'LEGER')}
                                className={`px-4 sm:px-6 py-2 rounded-lg font-bold transition ${appetiteLevel === 'LEGER'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                    }`}
                            >
                                🥗 Léger
                            </button>
                            <button
                                onClick={() => setAppetiteLevel(appetiteLevel === 'CONSISTANT' ? '' : 'CONSISTANT')}
                                className={`px-4 sm:px-6 py-2 rounded-lg font-bold transition ${appetiteLevel === 'CONSISTANT'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                    }`}
                            >
                                🍲 Consistant
                            </button>
                        </div>
                    </div>

                    {/* Flavor Profile - Sucré, Salé, Épicé */}
                    <div className="mb-6">
                        <h3 className="font-bold mb-3">Saveur</h3>
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
                            {['SUCRE', 'SALE', 'EPICE', 'MIX'].map((flavor) => (
                                <button
                                    key={flavor}
                                    onClick={() =>
                                        setFlavorProfile(flavorProfile === flavor ? '' : flavor)
                                    }
                                    className={`px-4 py-2 rounded-lg font-bold transition ${flavorProfile === flavor
                                        ? 'bg-green-500 text-white'
                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                        }`}
                                >
                                    {flavor === 'SUCRE' && '🍫 Sucré'}
                                    {flavor === 'SALE' && '🧂 Salé'}
                                    {flavor === 'EPICE' && '🌶️ Épicé'}
                                    {flavor === 'MIX' && '🎨 Mix'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Cuisine */}
                    <div className="mb-6">
                        <h3 className="font-bold mb-3">Cuisine</h3>
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-3 lg:grid-cols-5">
                            {['LOCAL', 'INDIAN', 'CHINESE', 'ITALIAN', 'EUROPEAN'].map(
                                (c) => (
                                    <button
                                        key={c}
                                        onClick={() => setCuisine(cuisine === c ? '' : c)}
                                        className={`px-4 py-2 rounded-lg font-bold transition ${cuisine === c
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                            }`}
                                    >
                                        {c === 'LOCAL' && '🇧🇯 Local'}
                                        {c === 'INDIAN' && '🇮🇳 Indien'}
                                        {c === 'CHINESE' && '🇨🇳 Chinois'}
                                        {c === 'ITALIAN' && '🇮🇹 Italien'}
                                        {c === 'EUROPEAN' && '🇪🇺 Européen'}
                                    </button>
                                )
                            )}
                        </div>
                    </div>

                    {/* Reset Filters */}
                    <button
                        onClick={() => {
                            setAppetiteLevel('');
                            setFlavorProfile('');
                            setCuisine('');
                        }}
                        className="w-full sm:w-auto px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                    >
                        Réinitialiser filtres
                    </button>
                </div>

                {/* Restaurants Grid */}
                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-gray-600">Chargement des restaurants...</p>
                    </div>
                ) : restaurants.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-600 text-lg">
                            {hasFilters
                                ? 'Aucun restaurant ne propose de plat correspondant à vos filtres'
                                : 'Aucun restaurant ouvert pour le moment'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                        {restaurants.map((restaurant) => {
                            const cover = restaurant.bannerImage || restaurant.logo;
                            return (
                                <div
                                    key={restaurant.id}
                                    className="bg-white rounded-lg shadow hover:shadow-lg transition overflow-hidden flex flex-col"
                                >
                                    {/* Restaurant Image */}
                                    {cover ? (
                                        <img
                                            src={cover}
                                            alt={restaurant.name}
                                            className="w-full h-40 sm:h-48 object-cover"
                                        />
                                    ) : (
                                        <div
                                            aria-hidden="true"
                                            className="w-full h-40 sm:h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-5xl font-bold text-gray-400"
                                        >
                                            {restaurant.name.charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    <div className="p-4 flex-1 flex flex-col">
                                        {/* Name & Rating */}
                                        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 mb-4">
                                            <h3 className="text-lg font-bold break-words min-w-0">{restaurant.name}</h3>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <span className="text-yellow-500">⭐</span>
                                                <span className="font-bold">{restaurant.rating.toFixed(1)}</span>
                                                <span className="text-gray-600 text-sm">
                                                    ({restaurant.reviewCount} avis)
                                                </span>
                                            </div>
                                        </div>

                                        {/* Top Meals */}
                                        <h4 className="text-sm font-bold text-gray-500 uppercase mb-2">
                                            Meilleurs plats
                                        </h4>
                                        <ul className="divide-y divide-gray-100">
                                            {restaurant.topMeals.map((meal) => {
                                                const price = meal.discountPrice ?? meal.price;
                                                return (
                                                    <li
                                                        key={meal.id}
                                                        className="flex items-center justify-between gap-3 py-2"
                                                    >
                                                        <span className="font-medium min-w-0 break-words">{meal.name}</span>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <span className="font-bold text-blue-600">
                                                                {price.toLocaleString()} XOF
                                                            </span>
                                                            <button
                                                                onClick={() => {
                                                                    addToCart({
                                                                        id: `${meal.id}-${Date.now()}`,
                                                                        mealId: meal.id,
                                                                        mealName: meal.name,
                                                                        price,
                                                                        quantity: 1,
                                                                        restaurantId: restaurant.id,
                                                                        restaurantName: restaurant.name,
                                                                        restaurantLogo: restaurant.logo ?? undefined,
                                                                        image: meal.image ?? undefined,
                                                                    });
                                                                    alert('✅ Plat ajouté au panier!');
                                                                }}
                                                                aria-label={`Ajouter ${meal.name} au panier`}
                                                                className="w-9 h-9 shrink-0 rounded-full bg-blue-500 text-white font-bold hover:bg-blue-600"
                                                            >
                                                                +
                                                            </button>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
