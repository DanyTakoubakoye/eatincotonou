'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type OrderItem = {
  quantity: number;
  priceAtOrderTime: number;
  meal: { name: string };
};

type Order = {
  id: string;
  status: string;
  total: number;
  createdAt: string;
  restaurant: { name: string };
  items: OrderItem[];
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente de paiement',
  CONFIRMED: 'Confirmée',
};

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/orders/mine')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erreur inconnue');
        setOrders(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="p-8 text-center text-gray-600">Chargement...</p>;
  }

  if (error) {
    return <p className="p-8 text-center text-red-600">{error}</p>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Mes commandes</h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-6 sm:p-8 text-center">
          <p className="text-gray-600 mb-4">Vous n'avez pas encore de commande.</p>
          <Link href="/restaurants" className="text-blue-600 font-bold">
            Voir les restaurants
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="bg-white rounded-lg shadow p-4 sm:p-6">
              <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between mb-3">
                <div className="min-w-0">
                  <p className="font-bold text-lg break-words">{order.restaurant.name}</p>
                  <p className="text-sm text-gray-500">
                    #{order.id.slice(-6)} · {new Date(order.createdAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-sm font-bold px-3 py-1 rounded-full ${
                    order.status === 'CONFIRMED'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
              </div>

              <ul className="text-gray-700 mb-3 space-y-1">
                {order.items.map((item, index) => (
                  <li key={index}>
                    {item.quantity} × {item.meal.name}
                  </li>
                ))}
              </ul>

              <p className="font-bold text-right">{order.total} F CFA</p>

              {order.status === 'PENDING' && (
                <div className="text-right mt-3">
                  <Link href="/checkout" prefetch={false} className="text-blue-600 font-bold text-sm">
                    Reprendre le paiement
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}