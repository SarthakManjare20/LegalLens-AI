import React, { useRef, useEffect, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = worker;
export default function Pdf({ id, page, go, total }) {
  const ref = useRef();
  const [pdf, set] = useState(null),
    [error, fail] = useState(false);
  useEffect(() => {
    let alive = true;
    const task = getDocument({
      url: "/api/docs/" + id + "/pdf",
      isEvalSupported: false,
    });
    task.promise
      .then((result) => {
        if (alive) set(result);
      })
      .catch((e) => {
        if (alive) {
          console.error(e);
          fail(true);
        }
      });
    return () => {
      alive = false;
      task.destroy();
    };
  }, [id]);
  useEffect(() => {
    if (!pdf) return;
    let alive = true,
      render;
    pdf
      .getPage(page)
      .then((p) => {
        if (!alive) return;
        const canvas = ref.current;
        const size = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({
          scale: 1500 / Math.max(size.width, size.height),
        });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        render = p.render({ canvas, viewport });
        return render.promise;
      })
      .catch((e) => {
        if (alive) {
          console.error(e);
          fail(true);
        }
      });
    return () => {
      alive = false;
      render?.cancel();
    };
  }, [page, pdf]);
  return (
    <>
      <div className="preview">
        {error ? (
          <p>Open the original PDF using the link above.</p>
        ) : (
          <canvas ref={ref} aria-label={"PDF page " + page} />
        )}
      </div>
      <div className="pager">
        <button disabled={page <= 1} onClick={() => go(page - 1)}>
          Previous
        </button>
        {page} / {total}
        <button disabled={page >= total} onClick={() => go(page + 1)}>
          Next
        </button>
      </div>
    </>
  );
}
