import { Request, Response, NextFunction } from "express";

// Encapsula handlers assíncronos para que rejeições de Promise sejam
// encaminhadas ao middleware de erro do Express (em vez de crashar o processo).
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
