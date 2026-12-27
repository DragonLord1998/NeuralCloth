"""The skin of a character in any pose, as tensors on the device the fabric is computed on."""

import numpy as np
import torch


class Posed:
    def __init__(self, body, device):
        t = lambda a, k=torch.float32: torch.tensor(np.asarray(a), dtype=k, device=device)
        self.body, self.device = body, device
        self.file, self.bones, self.weights, self.f = t(body.file), t(body.bones, torch.long), t(body.weights), t(body.f, torch.long)
        self.pick = t(body.pick, torch.long)

    def matrices(self, turns, places):
        return torch.tensor(self.body.c.matrices(np.asarray(turns, float), np.asarray(places, float)), dtype=torch.float32, device=self.device)

    def move(self, M, x, bones, weights):
        """points of the file, moved by the bones they hang on"""
        A = (weights[:, :, None, None] * M[bones]).sum(1)
        return torch.einsum("nab,nb->na", A[..., :3], x) + A[..., 3]

    def __call__(self, turns, places, offset=None):
        x = self.file if offset is None else self.file + torch.as_tensor(np.asarray(offset, np.float32), device=self.device)[self.pick]
        return self.move(self.matrices(turns, places), x, self.bones, self.weights)

    def normals(self, x):
        f = self.f
        c = torch.linalg.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]])
        n = torch.zeros_like(x)
        for k in range(3):
            n.index_add_(0, f[:, k], c)
        return torch.nn.functional.normalize(n, dim=1)
