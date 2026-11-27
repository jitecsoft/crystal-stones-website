import Image from "next/image";
import Link from "next/link";

/** A team-catalogue product shown alongside the static reference materials,
 *  using its published cover (or an honest illustrative fallback). */
export function ProductReferenceCard({
  name,
  summary,
  meta,
  image,
  imageAlt,
  imageNote,
  href,
}: {
  name: string;
  summary: string;
  meta: string;
  image: string;
  imageAlt: string;
  imageNote: string;
  href: string;
}) {
  return (
    <article className="material-card">
      <Link className="material-card__link" href={href}>
        <div className="material-image">
          <Image src={image} alt={imageAlt} fill sizes="(max-width: 650px) 100vw, (max-width: 1000px) 50vw, 33vw" unoptimized={image.startsWith("http")} />
        </div>
        <div className="material-card__body">
          <p className="material-card__meta">{meta}</p>
          <h2>{name}</h2>
          {summary && <p className="material-card__summary">{summary}</p>}
          <p className="material-card__note">{imageNote}</p>
          <span className="material-card__link-text">View material details <span aria-hidden="true">↗</span></span>
        </div>
      </Link>
    </article>
  );
}
