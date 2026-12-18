/**
 * 繁簡轉換（伺服器端）
 *
 * 片源大多使用簡體片名，因此搜尋前先把搜尋字從「台灣正體＋台灣用詞」
 * 轉成「簡體＋大陸用詞」，例如：鬥羅大陸 → 斗罗大陆、影片 → 视频。
 * 只載入轉簡體方向的小詞庫（約 100 KB），避免 Edge 函式過大。
 */

type ConvertFn = (text: string) => string;

let twToCnPromise: Promise<ConvertFn> | null = null;

const HAN_REGEX = /[㐀-鿿]/;

function getTwToCn(): Promise<ConvertFn> {
  if (!twToCnPromise) {
    twToCnPromise = import('opencc-js/t2cn').then(({ Converter }) =>
      Converter({ from: 'twp', to: 'cn' })
    );
  }
  return twToCnPromise;
}

export async function toSimplifiedQuery(query: string): Promise<string> {
  if (!query || !HAN_REGEX.test(query)) return query;
  try {
    const convert = await getTwToCn();
    return convert(query);
  } catch {
    twToCnPromise = null;
    return query;
  }
}
