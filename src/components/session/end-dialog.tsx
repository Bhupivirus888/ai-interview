"use client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function EndDialog({ open, onOpenChange, onConfirm, answered }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; answered: number }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End the interview now?</DialogTitle>
          <DialogDescription>
            {answered > 0
              ? `Your report will be based on the ${answered} question(s) you've answered. The current unanswered question won't count.`
              : "You haven't answered any questions yet, so the report will be empty."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep going
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            End and see report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
