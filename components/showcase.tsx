import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { projects } from "@/content/projects";
import { moments } from "@/content/life";
import { publicPath } from "@/lib/site";

export function SectionTitle({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="section-title flex items-center justify-between border-b border-line pb-5">
      <h2 className="section-heading">{title}</h2>
      <Link
        href={href}
        className="inline-flex items-center gap-2 text-sm text-secondary hover:text-accent"
      >
        {more}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function ProjectList({ featured = false }: { featured?: boolean }) {
  const Title = featured ? "h3" : "h2";
  const list = featured ? projects.slice(0, 2) : projects;
  return (
    <ul className="grid gap-9 sm:grid-cols-2 sm:gap-8">
      {list.map((project) => (
        <li key={project.href}>
          <Link className="project-link group block" href={project.href}>
            <div className="project-cover" aria-hidden>
              <Image
                src={publicPath(project.image)}
                alt=""
                width={760}
                height={475}
                className="size-full object-cover"
              />
              {project.href === "/projects/postcard" && (
                <div className="mini-postcard">
                  <Image src={publicPath(project.image)} alt="" width={360} height={225} />
                  <span>Greetings from the coast</span>
                </div>
              )}
              {project.href === "/projects/palette" && moments.length > 0 && (
                <div className="mini-palette">
                  {moments[0].colors.map((color) => (
                    <i key={color} style={{ backgroundColor: color }} />
                  ))}
                </div>
              )}
            </div>
            <div className="mt-5 flex items-center justify-between">
              <Title className="text-xl font-semibold group-hover:text-accent">
                {project.title}
              </Title>
              <ArrowUpRight size={20} className="text-muted group-hover:text-accent" />
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-secondary">{project.description}</p>
            <p className="mt-3 text-sm text-muted">{project.stack.join("　·　")}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LifePreview() {
  return (
    <ul className="grid gap-6 sm:grid-cols-3">
      {moments.slice(0, 3).map((entry) => (
        <li key={entry.id}>
          <Link href={`/life#${entry.id}`} className="group block">
            <div className="overflow-hidden rounded-xl">
              <Image
                src={publicPath(entry.image)}
                alt={entry.alt}
                width={640}
                height={400}
                className="aspect-[1.6] w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-semibold group-hover:text-accent">{entry.title}</h3>
              <time dateTime={entry.date} className="text-sm text-muted">
                {entry.date.replaceAll("-", ".")}
              </time>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
