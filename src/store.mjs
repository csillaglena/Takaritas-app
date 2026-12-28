import { get, update, del } from "idb-keyval";
import { blank, equal, merge, validate } from "./model.mjs";
export function store(client, user, render, status) {
  const key = client.supabaseUrl + user;
  let busy = false,
    closed = false,
    timer,
    ready = false;
  const channel = new BroadcastChannel(key);
  async function refresh() {
    let item = await get(key);
    if (item && !closed) {
      ready = true;
      render(item.data);
      status(
        !navigator.onLine
          ? "offline"
          : equal(item.base, item.data)
            ? "ok"
            : "pending",
      );
    }
  }
  channel.onmessage = refresh;
  async function sync() {
    if (closed || busy) return;
    if (!navigator.onLine) {
      status("offline");
      return;
    }
    busy = true;
    try {
      const cache = await get(key);
      if (cache?.rev !== undefined) {
        const head = await client
          .from("cleaning")
          .select("rev")
          .eq("id", 1)
          .abortSignal(AbortSignal.timeout(15000))
          .single();
        if (head.error) throw Error();
        if (head.data.rev === cache.rev && equal(cache.base, cache.data)) {
          await refresh();
          return;
        }
      }
      let { data: row, error } = await client
        .from("cleaning")
        .select("rev,data")
        .eq("id", 1)
        .abortSignal(AbortSignal.timeout(15000))
        .single();
      if (closed) return;
      if (error || !row) throw Error();
      const server = row.data ? validate(row.data) : blank();
      let item = await get(key),
        base = item?.base ?? blank(),
        local = item?.data ?? base;
      if (item?.rev > row.rev) return;
      let merged = merge(base, local, server),
        revision = row.rev;
      if (!equal(server, merged)) {
        const result = await client
          .from("cleaning")
          .update({ rev: row.rev + 1, data: merged })
          .eq("id", 1)
          .eq("rev", row.rev)
          .select("rev")
          .abortSignal(AbortSignal.timeout(15000));
        if (result.error) throw Error();
        if (!result.data.length) {
          status("pending");
          schedule();
          return;
        }
        revision++;
      }
      if (closed) return;
      if (
        !item ||
        revision !== item.rev ||
        !equal(merged, base) ||
        !equal(local, base)
      ) {
        await update(key, (current) =>
          current?.rev > revision
            ? current
            : {
                rev: revision,
                base: merged,
                data: merge(local, current?.data ?? local, merged),
              },
        );
        channel.postMessage(1);
      }
      await refresh();
    } catch {
      if (!closed) status(navigator.onLine ? "error" : "offline");
    } finally {
      busy = false;
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(sync, 250);
  }
  async function edit(fn) {
    if (!ready || closed) return;
    status("pending");
    try {
      await update(key, (item) => {
        let next = structuredClone(item.data);
        item.data = JSON.parse(JSON.stringify(fn(next) || next));
        return item;
      });
      channel.postMessage(1);
      await refresh();
      schedule();
    } catch {
      status("failed");
      alert(
        document.documentElement.lang === "hu"
          ? "Nem sikerült menteni. Ellenőrizd a tárhelyet!"
          : "Speichern fehlgeschlagen. Speicherplatz prüfen!",
      );
    }
  }
  function close() {
    closed = true;
    clearInterval(loop);
    clearTimeout(timer);
    channel.close();
    window.removeEventListener("online", sync);
    window.removeEventListener("offline", refresh);
  }
  const loop = setInterval(sync, 6000);
  window.addEventListener("online", sync);
  window.addEventListener("offline", refresh);
  refresh().then(sync);
  return {
    edit,
    sync,
    close,
    clear: async () => {
      close();
      await del(key);
    },
  };
}
