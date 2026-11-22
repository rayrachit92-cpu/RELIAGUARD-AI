import torch
import torch.nn as nn

class LSTMRULPredictor(nn.Module):
    """
    Research-grade 2-layer LSTM architecture for Turbofan RUL Prediction.
    - 2 LSTM layers with 64 hidden units
    - Dropout = 0.2 between layers and before dense layer
    - Linear projection to scalar Remaining Useful Life (RUL)
    """
    def __init__(self, input_dim: int = 14, hidden_dim: int = 64, num_layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0
        )
        self.dropout = nn.Dropout(p=dropout)
        self.fc = nn.Linear(hidden_dim, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (batch_size, seq_len=30, input_dim=14)
        out, _ = self.lstm(x)
        # Take the output at the last time step
        last_step = out[:, -1, :]
        dropped = self.dropout(last_step)
        rul = self.fc(dropped)
        return rul.squeeze(-1)


class GRURULPredictor(nn.Module):
    """
    Research-grade 2-layer GRU architecture for Turbofan RUL Prediction.
    - 2 GRU layers with 64 hidden units (Update & Reset gates, single hidden state)
    - Dropout = 0.2 between layers and before dense layer
    - Linear projection to scalar Remaining Useful Life (RUL)
    """
    def __init__(self, input_dim: int = 14, hidden_dim: int = 64, num_layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        self.gru = nn.GRU(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0
        )
        self.dropout = nn.Dropout(p=dropout)
        self.fc = nn.Linear(hidden_dim, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (batch_size, seq_len=30, input_dim=14)
        out, _ = self.gru(x)
        last_step = out[:, -1, :]
        dropped = self.dropout(last_step)
        rul = self.fc(dropped)
        return rul.squeeze(-1)
