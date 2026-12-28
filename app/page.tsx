import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-blue-100">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 py-10 sm:py-14 md:py-20 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-gray-900">
          🍽️ eatinCotonou
        </h1>
        <p className="text-lg sm:text-xl md:text-2xl text-gray-700 mb-8">
          Commandez ici vos plats favoris en toute simplicité
        </p>

        {/* Main CTA */}
        <Link
          href="/restaurants"
          className="inline-block w-full sm:w-auto bg-blue-500 text-white font-bold py-3 px-6 sm:py-4 sm:px-8 rounded-lg hover:bg-blue-600 text-lg sm:text-xl mb-4 md:mb-12"
        >
          Découvrir les restaurants →
        </Link>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 mt-8 md:mt-16">
          {[
            { href: '/restaurants?appetiteLevel=LEGER', emoji: '🥗', title: 'Je veux manger léger', text: 'Salades, fruits, snacks' },
            { href: '/restaurants?appetiteLevel=CONSISTANT', emoji: '🍲', title: 'Je veux manger consistant', text: 'Plats complets, vrais repas' },
            { href: '/restaurants?delivery=rapide', emoji: '⚡', title: 'Je veux une livraison rapide', text: 'Reçois ta commande en 30min' },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="block sm:last:col-span-2 lg:last:col-span-1 bg-white p-5 md:p-6 rounded-lg shadow transition hover:shadow-xl hover:-translate-y-1 hover:bg-blue-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
            >
              <h3 className="text-xl md:text-2xl mb-3">
                {card.emoji} {card.title}
              </h3>
              <p className="text-gray-600">{card.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}