import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import type { Project } from '../types/entry';
import { db } from '../lib/firebase';

export function useProjects(user: User) {
  const uid = user.uid;
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!db) return;
    const projectsQuery = query(collection(db, 'users', uid, 'projects'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(projectsQuery, (snapshot) => {
      setProjects(snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) })));
    });
    return unsubscribe;
  }, [uid]);

  const addProject = useCallback(
    async (input: { name: string; color: string }) => {
      if (!db) return;
      const projectData: Omit<Project, 'id'> = { ...input, createdAt: new Date().toISOString() };
      await addDoc(collection(db, 'users', uid, 'projects'), projectData);
    },
    [uid],
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<Pick<Project, 'name' | 'color'>>) => {
      if (!db) return;
      await updateDoc(doc(db, 'users', uid, 'projects', id), patch);
    },
    [uid],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (!db) return;
      await deleteDoc(doc(db, 'users', uid, 'projects', id));
    },
    [uid],
  );

  return { projects, addProject, updateProject, deleteProject };
}
