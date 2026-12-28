import RestaurantsClient from './RestaurantsClient';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

export default async function RestaurantsPage({ searchParams }: { searchParams: SearchParams }) {
    const params = await searchParams;
    const delivery = first(params.delivery);
    const appetite = first(params.appetiteLevel);

    // delivery=rapide : aucun filtre d'appétit, tri par défaut (le tri « rapide » viendra plus tard)
    const initialAppetiteLevel =
        delivery !== 'rapide' && (appetite === 'LEGER' || appetite === 'CONSISTANT') ? appetite : '';

    return <RestaurantsClient key={initialAppetiteLevel} initialAppetiteLevel={initialAppetiteLevel} />;
}
