import torch.nn as nn
from torchvision import models


class PhotoZNet(nn.Module):
    """ResNet18 с 5 входными каналами (u, g, r, i, z) — как в LEARNING.ipynb."""

    def __init__(self):
        super().__init__()
        self.net = models.resnet18(weights=None)
        self.net.conv1 = nn.Conv2d(5, 64, kernel_size=7, stride=2, padding=3)
        self.net.fc = nn.Sequential(
            nn.Linear(512, 128),
            nn.ReLU(),
            nn.Linear(128, 1),
        )

    def forward(self, x):
        return self.net(x).squeeze(1)


class PhotoZNetV2(nn.Module):
    """EfficientNet-based регрессор (формат best_model2.pt)."""

    def __init__(self, in_channels: int = 10):
        super().__init__()
        backbone = models.efficientnet_b0(weights=None)
        first = backbone.features[0][0]
        backbone.features[0][0] = nn.Conv2d(
            in_channels=in_channels,
            out_channels=first.out_channels,
            kernel_size=first.kernel_size,
            stride=first.stride,
            padding=first.padding,
            bias=(first.bias is not None),
        )
        backbone.classifier = nn.Sequential(
            nn.Dropout(p=0.2),
            nn.Linear(1280, 512),
            nn.ReLU(inplace=True),
            nn.Dropout(p=0.2),
            nn.Linear(512, 128),
            nn.ReLU(inplace=True),
            nn.Linear(128, 1),
        )
        self.backbone = backbone

    def forward(self, x):
        return self.backbone(x).squeeze(1)
