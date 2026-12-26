import { getVideoById, searchVideos } from '../../_lib/eporner';
import { parseKeywords } from '../../_lib/format';
import VaultHeader from '../../_components/VaultHeader';
import VaultWatchStudio from '../../_components/VaultWatchStudio';
import VaultErrorState from '../../_components/VaultErrorState';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const result = await getVideoById(id);

  return {
    title: result.ok && result.data?.title ? result.data.title : 'Xem video',
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  };
}

export default async function VaultWatchPage({ params }) {
  const { id } = await params;
  const result = await getVideoById(id);

  if (!result.ok) {
    return (
      <>
        <VaultHeader />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 pb-28 pt-6 sm:px-6 lg:px-10">
          <VaultErrorState
            status={result.status}
            title={result.title}
            message={result.message}
            retryAfter={result.retryAfter}
            showBackToVault
          />
        </main>
      </>
    );
  }

  const video = result.data;
  const categories = Array.isArray(video.categories) ? video.categories : [];
  const keywords = parseKeywords(video.keywords, 6);

  const relatedSeed = categories[0]?.name || keywords[0] || '';
  const relatedVideosPromise = relatedSeed
    ? searchVideos({
        query: relatedSeed,
        per_page: 10,
        order: 'most-popular',
        thumbsize: 'medium',
      }).then((res) =>
        res?.ok
          ? res.data.videos.filter((v) => v.id !== video.id).slice(0, 8)
          : []
      )
    : Promise.resolve([]);

  return (
    <>
      <VaultHeader />
      <VaultWatchStudio
        video={video}
        relatedVideosPromise={relatedVideosPromise}
      />
    </>
  );
}
