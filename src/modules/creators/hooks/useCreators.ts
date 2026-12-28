import { useCallback } from "react";
import { DocumentSnapshot } from "firebase/firestore";
import { useCursorPagination } from "@/lib/useCursorPagination";
import { creatorsService, InvitationStatus } from "../services/creators.service";

export const useCreators = (pageSize: number) => {
    const fetcher = useCallback(
        async (cursor: DocumentSnapshot | null) => {
            const { creators, lastDoc, total } = await creatorsService.getCreators(pageSize, cursor);
            return { items: creators, lastDoc, total };
        },
        [pageSize]
    );
    const { items, setItems, ...page } = useCursorPagination(fetcher, pageSize);

    const setStatus = (id: string, invitation_status: InvitationStatus) =>
        setItems((prev) => prev && prev.map((c) => (c.id === id ? { ...c, invitation_status } : c)));

    return { ...page, creators: items, setStatus };
};
