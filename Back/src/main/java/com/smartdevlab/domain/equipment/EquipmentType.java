package com.smartdevlab.domain.equipment;

public enum EquipmentType {
    GPU_NODE(true),
    IOT_CLUSTER(true),
    VR_HEADSET(false),
    IOT_KIT(false);

    private final boolean computing;

    EquipmentType(boolean computing) {
        this.computing = computing;
    }

    /** Computing resources get a container session, physical ones are borrowed from a locker. */
    public boolean isComputing() {
        return computing;
    }
}
