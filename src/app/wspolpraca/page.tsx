import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';

export default async function WspolpracaPage() {
  const filePath = path.join(process.cwd(), 'wspolpraca.md');
  const fileContents = fs.readFileSync(filePath, 'utf8');
  const { content } = matter(fileContents);
  const processedContent = await remark().use(html).process(content);

  return (
    <article
      className="prose prose-base sm:prose-lg prose-slate dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100 prose-headings:font-bold prose-a:text-blue-600 dark:prose-a:text-blue-400 hover:prose-a:underline"
      dangerouslySetInnerHTML={{ __html: processedContent.toString() }}
    />
  );
}