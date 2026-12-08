import {
  Calendar,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  HardDrive,
  ListChecks,
  Mail,
  MessageSquare,
  Presentation,
  StickyNote,
  Users,
  Video,
} from 'lucide-react';
import type { WorkspaceAppId } from '../types/kortex';

export function WorkspaceAppIcon({
  appId,
  className = 'w-4 h-4',
}: {
  appId: WorkspaceAppId;
  className?: string;
}) {
  switch (appId) {
    case 'gmail':
      return <Mail className={`${className} text-rose-500`} />;
    case 'docs':
      return <FileText className={`${className} text-blue-600 dark:text-blue-400`} />;
    case 'sheets':
      return <FileSpreadsheet className={`${className} text-emerald-600 dark:text-emerald-400`} />;
    case 'forms':
      return <ListChecks className={`${className} text-purple-600 dark:text-purple-400`} />;
    case 'contacts':
      return <Users className={`${className} text-sky-600 dark:text-sky-400`} />;
    case 'drive':
      return <HardDrive className={`${className} text-amber-500`} />;
    case 'calendar':
      return <Calendar className={`${className} text-sky-500`} />;
    case 'slides':
      return <Presentation className={`${className} text-amber-600 dark:text-amber-400`} />;
    case 'tasks':
      return <CheckSquare className={`${className} text-indigo-500`} />;
    case 'chat':
      return <MessageSquare className={`${className} text-emerald-500`} />;
    case 'keep':
      return <StickyNote className={`${className} text-yellow-500`} />;
    case 'meet':
      return <Video className={`${className} text-teal-500`} />;
  }
}
