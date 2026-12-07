package com.smartdevlab.config;

import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentType;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.user.ITAgent;
import com.smartdevlab.domain.user.Student;
import com.smartdevlab.domain.user.TechAdmin;
import com.smartdevlab.repository.EquipmentRepository;
import com.smartdevlab.repository.SoftwareImageRepository;
import com.smartdevlab.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fills an EMPTY database on the first start: three accounts (one per role), the equipment catalog and the
 * software images. It creates NO reservations and NO sessions. Nothing happens when data already exists.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final UserRepository users;
    private final EquipmentRepository equipment;
    private final SoftwareImageRepository images;
    private final PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() == 0) seedUsers();
        if (equipment.count() == 0) seedEquipment();
        if (images.count() == 0) seedImages();
    }

    private void seedUsers() {
        TechAdmin admin = new TechAdmin();
        admin.setEmail("admin@smartdevlab.edu");
        admin.setFullName("Lab Administrator");
        admin.setDepartment("Computer Science");
        admin.setPassword(encoder.encode("Admin123!"));
        users.save(admin);

        ITAgent agent = new ITAgent();
        agent.setEmail("agent@smartdevlab.edu");
        agent.setFullName("IT Agent");
        agent.setDepartment("Computer Science");
        agent.setPassword(encoder.encode("Agent123!"));
        users.save(agent);

        Student student = new Student();
        student.setEmail("student@smartdevlab.edu");
        student.setFullName("Alex Morgan");
        student.setDepartment("Computer Science");
        student.setStudentNumber("20240117");
        student.setHourQuota(40);
        student.setPassword(encoder.encode("Student123!"));
        users.save(student);

        log.info("Seeded demo accounts: admin@smartdevlab.edu / agent@smartdevlab.edu / student@smartdevlab.edu (see README for passwords)");
    }

    private void seedEquipment() {
        // GPU computing nodes
        equipment.save(computing("Atlas-01", EquipmentType.GPU_NODE, 3, "Intel Core i9-13900K", 24, 128, "RTX 4090", 24, "2 TB NVMe", "Lab B, rack 2",
                "Single-GPU node for training and fine-tuning."));
        equipment.save(computing("Atlas-02", EquipmentType.GPU_NODE, 3, "Intel Core i9-13900K", 24, 128, "RTX 4090", 24, "2 TB NVMe", "Lab B, rack 2",
                "Single-GPU node for training and fine-tuning."));
        equipment.save(computing("Cirrus-01", EquipmentType.GPU_NODE, 4, "AMD EPYC 7543", 64, 512, "2x NVIDIA A100 80 GB", 160, "8 TB NVMe", "Data room",
                "Dual-GPU server for large models."));
        equipment.save(computing("Dune-01", EquipmentType.GPU_NODE, 2, "AMD Ryzen 7 7700X", 8, 64, "RTX 4060", 8, "1 TB NVMe", "Lab A",
                "Entry GPU node for coursework and prototypes."));
        // IoT clusters
        equipment.save(computing("PiCluster-01", EquipmentType.IOT_CLUSTER, 2, "8x Raspberry Pi 5", 32, 64, null, null, "8x 256 GB SD", "Lab A",
                "Eight-board cluster for distributed and embedded experiments."));
        equipment.save(computing("JetsonCluster-01", EquipmentType.IOT_CLUSTER, 3, "4x Jetson Orin Nano", 24, 32, "4x Orin Nano GPU", 32, "4x 512 GB NVMe", "Lab A",
                "Jetson boards for edge AI and ROS."));
        // Physical equipment behind smart lockers
        equipment.save(physical("Quest-01", EquipmentType.VR_HEADSET, 2, 1, "Lab A, locker wall", "Standalone VR headset with two controllers."));
        equipment.save(physical("Quest-02", EquipmentType.VR_HEADSET, 2, 2, "Lab A, locker wall", "Standalone VR headset with two controllers."));
        equipment.save(physical("Quest-03", EquipmentType.VR_HEADSET, 2, 3, "Lab A, locker wall", "Standalone VR headset with two controllers."));
        equipment.save(physical("IoT Sensor Kit A", EquipmentType.IOT_KIT, 1, 4, "Lab A, locker wall", "Temperature, humidity, motion and light sensors with a Raspberry Pi."));
        equipment.save(physical("IoT Sensor Kit B", EquipmentType.IOT_KIT, 1, 5, "Lab A, locker wall", "Temperature, humidity, motion and light sensors with a Raspberry Pi."));
        equipment.save(physical("Jetson Dev Kit", EquipmentType.IOT_KIT, 3, 6, "Lab A, locker wall", "Jetson Orin developer kit with camera module."));
    }

    private void seedImages() {
        images.save(image("PyTorch 2.x (CUDA)", "pytorch:2.4-cuda12", "PyTorch, torchvision and JupyterLab with CUDA drivers.", EquipmentType.GPU_NODE));
        images.save(image("TensorFlow 2 (CUDA)", "tensorflow:2.17-gpu", "TensorFlow, Keras and TensorBoard.", EquipmentType.GPU_NODE));
        images.save(image("JupyterLab Data Science", "jupyter:datascience", "Python data stack: NumPy, pandas, scikit-learn.", null));
        images.save(image("ROS 2 Humble", "ros:humble", "ROS 2 with common robotics packages.", EquipmentType.IOT_CLUSTER));
        images.save(image("Embedded Linux (Yocto)", "yocto:scarthgap", "Yocto build environment for embedded Linux images.", EquipmentType.IOT_CLUSTER));
    }

    private Equipment computing(String name, EquipmentType type, int tier, String cpu, int cores, int ramGb,
                                String gpu, Integer gpuMemGb, String storage, String location, String description) {
        Equipment e = new Equipment();
        e.setName(name);
        e.setType(type);
        e.setTier(tier);
        e.setCpu(cpu);
        e.setCores(cores);
        e.setRamGb(ramGb);
        e.setGpu(gpu);
        e.setGpuMemGb(gpuMemGb);
        e.setStorage(storage);
        e.setLocation(location);
        e.setDescription(description);
        return e;
    }

    private Equipment physical(String name, EquipmentType type, int tier, int lockerId, String location, String description) {
        Equipment e = new Equipment();
        e.setName(name);
        e.setType(type);
        e.setTier(tier);
        e.setLockerId(lockerId);
        e.setLocation(location);
        e.setDescription(description);
        return e;
    }

    private SoftwareImage image(String name, String tag, String description, EquipmentType target) {
        SoftwareImage i = new SoftwareImage();
        i.setName(name);
        i.setTag(tag);
        i.setDescription(description);
        i.setTargetType(target);
        return i;
    }
}
