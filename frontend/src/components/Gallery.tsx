"use client";

import { useState } from "react";
import { ChevronIcon, GridDotsIcon, Modal } from "./ui";

export default function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [open, setOpen] = useState(false);
  const [mobileIdx, setMobileIdx] = useState(0);
  const list = photos.length ? photos : [""];
  const shown = list.slice(0, 5);
  const countClass = `gallery-${Math.min(shown.length, 5)}`;

  const stepMobile = (d: number) => {
    setMobileIdx((i) => (i + d + list.length) % list.length);
  };

  return (
    <>
      {/* Desktop / Tablet 5-photo Bento Grid */}
      <div className={`gallery ${countClass}`}>
        {shown.map((src, i) => (
          <button
            type="button"
            key={`${src}-${i}`}
            className={`cell ${i === 0 ? "main" : ""}`}
            onClick={() => setOpen(true)}
            aria-label={`Open photo ${i + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${title} photo ${i + 1}`} />
          </button>
        ))}
        <button type="button" className="show-all" onClick={() => setOpen(true)}>
          <GridDotsIcon size={14} />
          <span>Show all photos</span>
        </button>
      </div>

      {/* Mobile Full-Bleed Photo Carousel */}
      <div className="gallery-mobile">
        <button
          type="button"
          className="gallery-mobile-img"
          onClick={() => setOpen(true)}
          aria-label={`Open photo ${mobileIdx + 1} of ${list.length}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={list[mobileIdx]} alt={`${title} photo ${mobileIdx + 1}`} />
        </button>
        {list.length > 1 && (
          <>
            <button type="button" className="icon-btn gm-arrow l" onClick={() => stepMobile(-1)} aria-label="Previous photo">
              <ChevronIcon dir="left" size={12} />
            </button>
            <button type="button" className="icon-btn gm-arrow r" onClick={() => stepMobile(1)} aria-label="Next photo">
              <ChevronIcon dir="right" size={12} />
            </button>
          </>
        )}
        <span className="gm-count">{mobileIdx + 1} / {list.length}</span>
      </div>

      {open && (
        <Modal title={`${list.length} photos`} onClose={() => setOpen(false)} size="full">
          <div className="gallery-modal-grid">
            {list.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${src}-${i}`} src={src} alt={`${title} photo ${i + 1}`} className={i % 3 === 0 ? "wide" : ""} />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
