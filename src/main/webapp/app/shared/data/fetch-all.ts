import axios from 'axios';

const PAGE_SIZE = 500;
const IDS_PER_REQUEST = 100;

/**
 * Reads every page of a list API. The server returns 20 records unless asked for more,
 * which silently hides the newest people and skills.
 */
export const fetchAll = async <T>(url: string, query = ''): Promise<T[]> => {
  const records: T[] = [];
  for (let page = 0; ; page++) {
    const { data, headers } = await axios.get<T[]>(`${url}?${query ? `${query}&` : ''}page=${page}&size=${PAGE_SIZE}&sort=id,asc`);
    records.push(...data);
    if (data.length === 0 || records.length >= Number(headers['x-total-count'] ?? 0)) {
      return records;
    }
  }
};

/** Reads the records whose `field` is one of `ids`, in batches that keep the address short. */
export const fetchByIds = async <T>(url: string, field: string, ids: number[]): Promise<T[]> => {
  const batches: number[][] = [];
  for (let i = 0; i < ids.length; i += IDS_PER_REQUEST) {
    batches.push(ids.slice(i, i + IDS_PER_REQUEST));
  }
  const results = await Promise.all(batches.map(batch => fetchAll<T>(url, `${field}.in=${batch.join(',')}`)));
  return results.flat();
};
